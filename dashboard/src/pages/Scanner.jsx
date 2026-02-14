import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import jsQR from "jsqr";
import { useAuth } from "../context/AuthContext";

export default function Scanner() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  const [scannedText, setScannedText] = useState("");
  const [isScanning, setIsScanning] = useState(true);
  const [error, setError] = useState(null);
  const [fetchedData, setFetchedData] = useState(null);
  const [parsed, setParsed] = useState({
    medicine_name: "",
    expiry_date: "",
    usage: "",
  });
  const [loading, setLoading] = useState(false);
  const { token } = useAuth();

  // Start camera
  useEffect(() => {
    let mounted = true;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (!mounted) return;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          scanLoop();
        }
      } catch (e) {
        setError("Camera access denied or unavailable");
        console.error(e);
      }
    }

    startCamera();

    return () => {
      mounted = false;
      stopStream();
      cancelAnimationFrame(rafRef.current);
    };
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
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      try {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code?.data) {
          setScannedText(code.data);
          setIsScanning(false);
          stopStream();
          handleFetchOrDisplay(code.data);
          return;
        }
      } catch (e) {
        console.error("QR scan error:", e);
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  // Fetch page content via backend (avoids CORS), then parse medicine info
  const handleFetchOrDisplay = async (text) => {
    setFetchedData(null);
    setParsed({ medicine_name: "", expiry_date: "", usage: "" });
    setLoading(false);
    setError(null);

    try {
      const url = new URL(text); // throws if not a valid URL
      setLoading(true);

      const res = await fetch(
        "/rapid-stack--backend/api/fetch_url_content.php",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: url.href }),
          credentials: "include",
        },
      );

      const data = await res.json();
      if (!data.success) {
        // fallback to showing url
        setFetchedData({ url: url.href });
        return;
      }

      setFetchedData({ url: url.href, title: data.title });

      // combine title + text for parsing
      const targetText = (data.title || "") + "\n" + (data.text || "");
      const parsedFromPage = parseFromRawText(targetText);
      setParsed(parsedFromPage);
    } catch (e) {
      // Not a URL or fetch failed
      // Try to parse the scanned text directly (could be JSON or plain text)
      try {
        // If it's JSON, parse and try to extract fields
        const maybeJson = JSON.parse(text);
        // flatten common keys
        const jname =
          maybeJson.name ||
          maybeJson.medicine ||
          maybeJson.product ||
          maybeJson.title ||
          "";
        const jexpiry =
          maybeJson.expiry || maybeJson.expiry_date || maybeJson.expires || "";
        const jusage =
          maybeJson.use || maybeJson.usage || maybeJson.indication || "";
        if (jname || jexpiry || jusage) {
          setParsed({
            medicine_name: jname,
            expiry_date: jexpiry,
            usage: jusage,
          });
          setFetchedData({ text: "json" });
        } else {
          // fallback to raw text parsing
          const parsedRaw = parseFromRawText(text);
          setParsed(parsedRaw);
          setFetchedData({ text: true });
        }
      } catch (jerr) {
        // not JSON -- parse raw text for labels
        const parsedRaw = parseFromRawText(text);
        setParsed(parsedRaw);
        setFetchedData({ text: true });
      }
      console.warn("Fetch failed or not a URL:", e);
    } finally {
      setLoading(false);
    }
  };

  // Helper: parse medicine info from raw text (page text or scanned text)
  const parseFromRawText = (targetText) => {
    const out = { medicine_name: "", expiry_date: "", usage: "" };
    if (!targetText || typeof targetText !== "string") return out;

    // parse expiry date (YYYY-MM-DD or DD/MM/YYYY)
    const ymd = targetText.match(/(\d{4}-\d{2}-\d{2})/);
    if (ymd) out.expiry_date = ymd[1];
    else {
      const dmy = targetText.match(/(\d{2}\/\d{2}\/\d{4})/);
      if (dmy) {
        const parts = dmy[1].split("/");
        out.expiry_date = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    }

    // parse medicine name
    const nameLabel = targetText.match(
      /(?:Medicine|Product|Drug|Name|Brand)[:\-\s]+([A-Za-z0-9\s\-(),]+)/i,
    );
    if (nameLabel) out.medicine_name = nameLabel[1].trim();
    else {
      // fallback to title-like first line
      const firstLine = (targetText.split("\n")[0] || "").trim();
      if (firstLine.length > 3 && firstLine.length < 80)
        out.medicine_name = firstLine;
    }

    // parse usage/indication
    const usageLabel = targetText.match(
      /(?:Use|Usage|Indication|For)[:\-\s]+([^\.\n]{6,300})/i,
    );
    if (usageLabel) out.usage = usageLabel[1].trim();

    return out;
  };

  const handleRescan = () => {
    setScannedText("");
    setFetchedData(null);
    setIsScanning(true);
    setError(null);

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          scanLoop();
        }
      })
      .catch(() => setError("Camera restart failed"));
  };

  return (
    <div className="min-h-screen pt-16 bg-green-50">
      <div className="max-w-xl mx-auto p-4">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">QR Scanner</h1>
          <button
            onClick={() => navigate("/")}
            className="p-2 rounded hover:bg-gray-100"
          >
            <X />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="relative bg-black aspect-video">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            <canvas ref={canvasRef} className="hidden" />
            {isScanning && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-48 border-4 border-green-400 animate-pulse" />
              </div>
            )}
          </div>

          <div className="p-4">
            <p className="text-sm text-gray-600 mb-2">
              Point the camera at a QR code. It will detect automatically.
            </p>

            {scannedText && (
              <div>
                <div className="mb-3 p-3 bg-gray-50 rounded border border-gray-200 font-mono break-all">
                  {scannedText}
                </div>

                {loading && (
                  <div className="text-gray-500 mb-2">
                    Fetching page content...
                  </div>
                )}

                {fetchedData && (
                  <div className="mb-3 p-3 bg-gray-50 rounded border border-gray-200 text-sm">
                    <div className="font-medium">Source</div>
                    <div className="break-all">{fetchedData.url}</div>
                    {fetchedData.title && (
                      <div className="mt-2 text-gray-600">
                        Title: {fetchedData.title}
                      </div>
                    )}
                  </div>
                )}

                {/* Parsed fields */}
                <div className="mb-3 p-3 bg-white rounded border border-gray-200">
                  <h4 className="font-semibold mb-2">
                    Parsed Medicine Details
                  </h4>
                  <div className="text-sm text-gray-700">
                    <div>
                      <span className="font-medium">Name:</span>{" "}
                      {parsed.medicine_name || "Not found"}
                    </div>
                    <div>
                      <span className="font-medium">Expiry:</span>{" "}
                      {parsed.expiry_date
                        ? new Date(parsed.expiry_date).toLocaleDateString()
                        : "Not found"}
                    </div>
                    <div>
                      <span className="font-medium">Use:</span>{" "}
                      {parsed.usage || "Not found"}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleRescan}
                    className="px-4 py-2 bg-gray-100 rounded"
                  >
                    Rescan
                  </button>
                  <button
                    onClick={async () => {
                      if (!parsed.medicine_name || !parsed.expiry_date) {
                        setError("Parsed name and expiry required to save");
                        return;
                      }
                      setLoading(true);
                      try {
                        const resp = await fetch(
                          "/rapid-stack--backend/api/save_medicine.php",
                          {
                            method: "POST",
                            headers: {
                              "Content-Type": "application/json",
                              Authorization: `Bearer ${token}`,
                            },
                            credentials: "include",
                            body: JSON.stringify({
                              medicine_name: parsed.medicine_name,
                              expiry_date: parsed.expiry_date,
                              usage: parsed.usage,
                              qr_data: scannedText,
                            }),
                          },
                        );
                        const j = await resp.json();
                        if (j.success) {
                          setError(null);
                          setScannedText("");
                          setFetchedData(null);
                          setParsed({
                            medicine_name: "",
                            expiry_date: "",
                            usage: "",
                          });
                          // notify other parts of the app that a medicine was saved
                          try {
                            const detail = {
                              id: j.id || null,
                              medicine_name: parsed.medicine_name,
                              expiry_date: parsed.expiry_date,
                              usage: parsed.usage,
                            };
                            window.dispatchEvent(
                              new CustomEvent("medicineSaved", { detail }),
                            );
                          } catch (evtErr) {
                            console.warn(
                              "Could not dispatch medicineSaved event",
                              evtErr,
                            );
                          }
                          setTimeout(() => navigate("/"), 800);
                        } else {
                          setError(j.error || "Save failed");
                        }
                      } catch (err) {
                        setError("Network error saving medicine");
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="px-4 py-2 bg-green-500 text-white rounded disabled:opacity-60"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            {!scannedText && (
              <div className="text-center text-gray-500 mt-4">
                {isScanning ? "Scanning..." : "No QR detected"}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
