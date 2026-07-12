/**
 * Export health data to CSV
 */

function toCSV(rows, headers) {
  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.join(",")];
  rows.forEach((row) => lines.push(headers.map((h) => escape(row[h])).join(",")));
  return lines.join("\n");
}

function download(content, filename, type = "text/csv") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export async function exportWaterCSV(uid, waterService) {
  const data = await waterService.listRange(uid, 30);
  const csv = toCSV(data, ["date", "time", "amount"]);
  download(csv, `water-intake-${new Date().toLocaleDateString("en-CA")}.csv`);
}

export async function exportExerciseCSV(uid, exerciseService) {
  const data = await exerciseService.listRange(uid, 30);
  const csv = toCSV(data, ["date", "text", "time", "done"]);
  download(csv, `exercise-log-${new Date().toLocaleDateString("en-CA")}.csv`);
}

export async function exportMedicinesCSV(uid, medicineService) {
  const data = await medicineService.list(uid);
  const csv = toCSV(data, ["medicine_name", "expiry_date", "usage"]);
  download(csv, `medicines-${new Date().toLocaleDateString("en-CA")}.csv`);
}

export function exportAllJSON(data) {
  download(JSON.stringify(data, null, 2), `eco-vital-export-${new Date().toLocaleDateString("en-CA")}.json`, "application/json");
}
