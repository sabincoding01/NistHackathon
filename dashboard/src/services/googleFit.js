/**
 * Google Fit REST API service
 * Uses the Fitness REST API v1 with an OAuth2 access token
 * Docs: https://developers.google.com/fit/rest/v1/reference
 */

const FITNESS_API = "https://www.googleapis.com/fitness/v1/users/me";

// ─── Data Source IDs ──────────────────────────────────────────────────────────
const DATA_TYPES = {
  STEPS:          "derived:com.google.step_count.delta:com.google.android.gms:estimated_steps",
  HEART_RATE:     "derived:com.google.heart_rate.bpm:com.google.android.gms:merge_heart_rate_bpm",
  CALORIES:       "derived:com.google.calories.expended:com.google.android.gms:merge_calories_expended",
  DISTANCE:       "derived:com.google.distance.delta:com.google.android.gms:merge_distance_delta",
  ACTIVE_MINUTES: "derived:com.google.active_minutes:com.google.android.gms:merge_active_minutes",
  WEIGHT:         "derived:com.google.weight:com.google.android.gms:merge_weight",
  SLEEP:          "derived:com.google.sleep.segment:com.google.android.gms:merged",
};

function msToNs(ms) { return ms * 1_000_000; }
function daysAgoMs(days) { return Date.now() - days * 86_400_000; }
function startOfDayMs(daysAgo = 0) {
  const d = new Date(); d.setDate(d.getDate() - daysAgo);
  d.setHours(0, 0, 0, 0); return d.getTime();
}
function endOfDayMs(daysAgo = 0) {
  const d = new Date(); d.setDate(d.getDate() - daysAgo);
  d.setHours(23, 59, 59, 999); return d.getTime();
}

async function fitRequest(token, path, options = {}) {
  const res = await fetch(`${FITNESS_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Fit API error ${res.status}`);
  }
  return res.json();
}

// ─── Aggregate dataset query ──────────────────────────────────────────────────
async function aggregate(token, dataTypeName, startMs, endMs, durationMs = 86_400_000) {
  const body = {
    aggregateBy: [{ dataTypeName }],
    bucketByTime: { durationMillis: durationMs },
    startTimeMillis: startMs,
    endTimeMillis: endMs,
  };
  return fitRequest(token, "/dataset:aggregate", { method: "POST", body: JSON.stringify(body) });
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Get today's step count */
export async function getTodaySteps(token) {
  const data = await aggregate(
    token, "com.google.step_count.delta",
    startOfDayMs(), endOfDayMs()
  );
  const bucket = data.bucket?.[0];
  return bucket?.dataset?.[0]?.point?.[0]?.value?.[0]?.intVal ?? 0;
}

/** Get today's calories burned */
export async function getTodayCalories(token) {
  const data = await aggregate(
    token, "com.google.calories.expended",
    startOfDayMs(), endOfDayMs()
  );
  const val = data.bucket?.[0]?.dataset?.[0]?.point?.[0]?.value?.[0]?.fpVal ?? 0;
  return Math.round(val);
}

/** Get today's distance in km */
export async function getTodayDistance(token) {
  const data = await aggregate(
    token, "com.google.distance.delta",
    startOfDayMs(), endOfDayMs()
  );
  const val = data.bucket?.[0]?.dataset?.[0]?.point?.[0]?.value?.[0]?.fpVal ?? 0;
  return (val / 1000).toFixed(2);
}

/** Get today's active minutes */
export async function getTodayActiveMinutes(token) {
  const data = await aggregate(
    token, "com.google.active_minutes",
    startOfDayMs(), endOfDayMs()
  );
  return data.bucket?.[0]?.dataset?.[0]?.point?.[0]?.value?.[0]?.intVal ?? 0;
}

/** Get latest heart rate reading */
export async function getLatestHeartRate(token) {
  const data = await aggregate(
    token, "com.google.heart_rate.bpm",
    startOfDayMs(), endOfDayMs(), 3_600_000 // hourly buckets
  );
  const buckets = data.bucket || [];
  for (let i = buckets.length - 1; i >= 0; i--) {
    const pt = buckets[i]?.dataset?.[0]?.point?.[0];
    if (pt) return Math.round(pt.value?.[0]?.fpVal ?? 0);
  }
  return null;
}

/** Get steps for last N days [{date, steps}] */
export async function getStepsHistory(token, days = 7) {
  const data = await aggregate(
    token, "com.google.step_count.delta",
    startOfDayMs(days - 1), endOfDayMs(0)
  );
  return (data.bucket || []).map((b) => {
    const d = new Date(Number(b.startTimeMillis));
    return {
      date: d.toLocaleDateString("en-CA"),
      steps: b.dataset?.[0]?.point?.[0]?.value?.[0]?.intVal ?? 0,
    };
  });
}

/** Get latest body weight in kg */
export async function getLatestWeight(token) {
  const data = await aggregate(
    token, "com.google.weight",
    daysAgoMs(30), Date.now()
  );
  const buckets = data.bucket || [];
  for (let i = buckets.length - 1; i >= 0; i--) {
    const pt = buckets[i]?.dataset?.[0]?.point?.[0];
    if (pt) return (pt.value?.[0]?.fpVal ?? null)?.toFixed(1);
  }
  return null;
}

/** Get recent workout sessions */
export async function getWorkoutSessions(token, days = 7) {
  const startMs = daysAgoMs(days);
  const data = await fitRequest(
    token,
    `/sessions?startTime=${new Date(startMs).toISOString()}&endTime=${new Date().toISOString()}&activityType=8&activityType=9&activityType=7&activityType=1`
  );
  return (data.session || []).map((s) => ({
    id: s.id,
    name: s.name || "Workout",
    activityType: s.activityType,
    startMs: Number(s.startTimeMillis),
    endMs: Number(s.endTimeMillis),
    durationMin: Math.round((Number(s.endTimeMillis) - Number(s.startTimeMillis)) / 60000),
    date: new Date(Number(s.startTimeMillis)).toLocaleDateString("en-CA"),
  }));
}

/** Fetch all today's stats in one call */
export async function getTodayStats(token) {
  const [steps, calories, distance, activeMinutes, heartRate] = await Promise.all([
    getTodaySteps(token).catch(() => 0),
    getTodayCalories(token).catch(() => 0),
    getTodayDistance(token).catch(() => "0.00"),
    getTodayActiveMinutes(token).catch(() => 0),
    getLatestHeartRate(token).catch(() => null),
  ]);
  return { steps, calories, distance, activeMinutes, heartRate };
}
