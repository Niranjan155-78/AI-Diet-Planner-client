import React, { useState, useEffect } from "react";
import { logCalories, getCalorieLogs } from "../Services/calorieService";

export default function Calories() {
  const [meal, setMeal] = useState("");
  const [calories, setCalories] = useState("");
  const [status, setStatus] = useState("ate");
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    try {
      const res = await getCalorieLogs();
      setLogs(res.logs || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error("Error fetching calorie logs", err);
      setMsg(err.message || "Unable to load logs.");
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    if (
      status === "ate" &&
      (!meal.trim() || calories === "" || !Number.isFinite(Number(calories)))
    ) {
      setMsg("Please provide a meal name and valid calories.");
      return;
    }
    if (status === "ate" && Number(calories) < 0) {
      setMsg("Calories cannot be negative.");
      return;
    }
    setLoading(true);
    try {
      const skipped = status === "skipped";
      await logCalories(
        meal.trim() || (skipped ? "Skipped meal" : ""),
        skipped ? 0 : Number(calories),
        status,
      );
      setMsg("Log saved.");
      setMeal("");
      setCalories("");
      setStatus("ate");
      await fetchLogs();
    } catch (err) {
      console.error("Failed to log calories", err);
      setMsg(err.message || "Failed to add log.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-blue-50 p-4">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h2 className="text-2xl mb-2">Meal & Calorie Log</h2>
        <p className="mb-5 text-sm text-gray-600">
          Record what you ate or mark a meal as skipped.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset>
            <legend className="mb-2 font-medium text-gray-700">Did you eat this meal?</legend>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStatus("ate")}
                className={`rounded-lg border p-3 font-semibold ${
                  status === "ate"
                    ? "border-green-600 bg-green-50 text-green-700"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                Ate
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatus("skipped");
                  setCalories("");
                }}
                className={`rounded-lg border p-3 font-semibold ${
                  status === "skipped"
                    ? "border-orange-500 bg-orange-50 text-orange-700"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                Did not eat
              </button>
            </div>
          </fieldset>
          <input
            type="text"
            placeholder={
              status === "skipped"
                ? "Meal / snack skipped (optional)"
                : "Meal description"
            }
            value={meal}
            onChange={(e) => setMeal(e.target.value)}
            className="w-full border p-2 rounded"
          />
          {status === "ate" && (
            <input
              type="number"
              min="0"
              placeholder="Calories"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              className="w-full border p-2 rounded"
            />
          )}
          {msg && (
            <p
              role={msg === "Log saved." ? "status" : "alert"}
              className={msg === "Log saved." ? "text-green-600" : "text-red-500"}
            >
              {msg}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-500 text-white p-2 rounded"
          >
            {loading ? "Saving..." : "Save Meal Log"}
          </button>
        </form>
      </div>

      <div className="mt-6 w-full max-w-md bg-white p-6 rounded shadow-md">
        <h3 className="text-xl mb-2">Today's Logs ({total} cal)</h3>
        {logs.length === 0 ? (
          <p>No entries yet.</p>
        ) : (
          <ul className="list-disc ml-6 space-y-1">
            {logs.map((log) => (
              <li key={log._id || log.id}>
                {log.meal} -{" "}
                {log.status === "skipped" ? (
                  <span className="font-semibold text-orange-600">Did not eat</span>
                ) : (
                  <span>{log.calories} cal</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
