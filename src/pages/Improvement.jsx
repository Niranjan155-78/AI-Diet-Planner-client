import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  exportPersonalData,
  getCurrentWeight,
  updateCurrentWeight,
} from "../Services/authService";
import { createPersonalDataPdf } from "../utils/createPersonalDataPdf";

export default function Improvement() {
  const navigate = useNavigate();
  const [currentWeightKg, setCurrentWeightKg] = useState(null);
  const [weightInput, setWeightInput] = useState("");
  const [weightUpdatedAt, setWeightUpdatedAt] = useState(null);
  const [weightHistory, setWeightHistory] = useState([]);
  const [loadingWeight, setLoadingWeight] = useState(true);
  const [savingWeight, setSavingWeight] = useState(false);
  const [weightMessage, setWeightMessage] = useState("");
  const [exportingData, setExportingData] = useState(false);
  const [exportMessage, setExportMessage] = useState("");

  useEffect(() => {
    const loadCurrentWeight = async () => {
      try {
        const result = await getCurrentWeight();
        setCurrentWeightKg(result.currentWeightKg);
        setWeightInput(
          result.currentWeightKg == null ? "" : String(result.currentWeightKg),
        );
        setWeightUpdatedAt(result.currentWeightUpdatedAt);
        setWeightHistory(result.weightHistory || []);
      } catch (error) {
        console.error("Failed to load current weight:", error);
        setWeightMessage(
          error.response?.data?.message || "Unable to load your current weight.",
        );
      } finally {
        setLoadingWeight(false);
      }
    };

    loadCurrentWeight();
  }, []);

  const saveCurrentWeight = async (event) => {
    event.preventDefault();
    const parsedWeight = Number(weightInput);
    if (!Number.isFinite(parsedWeight) || parsedWeight < 20 || parsedWeight > 300) {
      setWeightMessage("Enter a weight between 20 and 300 kg.");
      return;
    }

    setSavingWeight(true);
    setWeightMessage("");
    try {
      const result = await updateCurrentWeight(parsedWeight);
      setCurrentWeightKg(result.currentWeightKg);
      setWeightUpdatedAt(result.currentWeightUpdatedAt);
      setWeightHistory(result.weightHistory || []);
      setWeightMessage("Current weight saved.");
    } catch (error) {
      console.error("Failed to save current weight:", error);
      setWeightMessage(
        error.response?.data?.message || "Unable to save your current weight.",
      );
    } finally {
      setSavingWeight(false);
    }
  };

  const downloadPersonalData = async () => {
    setExportingData(true);
    setExportMessage("");
    try {
      const data = await exportPersonalData();
      const pdf = createPersonalDataPdf(data);
      pdf.save(
        `diet-planner-data-${new Date().toISOString().slice(0, 10)}.pdf`,
      );
      setExportMessage("Your data export has been downloaded.");
    } catch (error) {
      console.error("Failed to export personal data:", error);
      setExportMessage(
        error.response?.data?.message || "Unable to export your data.",
      );
    } finally {
      setExportingData(false);
    }
  };

  const chartEntries = weightHistory.slice(-10);
  const weightValues = chartEntries.map((entry) => entry.weightKg);
  const minChartWeight = Math.min(...weightValues);
  const maxChartWeight = Math.max(...weightValues);
  const chartRange = Math.max(maxChartWeight - minChartWeight, 1);
  const chartPoints = chartEntries
    .map((entry, index) => {
      const x =
        chartEntries.length === 1
          ? 300
          : 24 + (index * 552) / (chartEntries.length - 1);
      const y = 158 - ((entry.weightKg - minChartWeight) / chartRange) * 112;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 p-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-800 mb-3">
            Improve Your Routine
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Use this page to save your latest weight, choose simple habits to
            work on, and find your diet plans. It offers general guidance, not
            medical advice.
          </p>
        </div>

        <section className="mb-10 grid overflow-hidden rounded-3xl bg-white shadow-lg md:grid-cols-2">
          <div className="flex flex-col justify-center p-8 md:p-10">
            <p className="mb-2 text-sm font-bold uppercase tracking-wide text-green-700">
              One step at a time
            </p>
            <h2 className="text-3xl font-bold text-gray-900">
              Small habits can make a meaningful difference.
            </h2>
            <p className="mt-4 text-gray-600">
              Start with one change that feels manageable today. Progress is
              built through steady, realistic steps.
            </p>
          </div>
          <img
            src="/assets/landing-hero1.jpeg"
            alt="People enjoying healthy food, movement, and hydration"
            className="h-64 w-full object-cover md:h-full md:min-h-80"
          />
        </section>

        <div className="grid gap-6 md:grid-cols-3 mb-10">
          <div className="bg-white p-6 rounded-3xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold text-gray-800 mb-3">
              Your Current Weight
            </h2>
            <p className="text-gray-600 mb-4">
              Save your latest measurement below. Your account keeps the
              current value and a history of dated entries.
            </p>
            <ul className="list-disc list-inside text-gray-700 space-y-2">
              <li>Update it whenever you want to check in</li>
              <li>Use My Plans to record whether you followed a plan</li>
            </ul>
            <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-sm font-medium text-gray-600">Current weight</p>
              <p className="mt-1 text-3xl font-bold text-blue-700">
                {loadingWeight
                  ? "Loading..."
                  : currentWeightKg == null
                    ? "Not recorded"
                    : `${currentWeightKg} kg`}
              </p>
              {weightUpdatedAt && (
                <p className="mt-1 text-xs text-gray-500">
                  Updated {new Date(weightUpdatedAt).toLocaleDateString()}
                </p>
              )}
              <form onSubmit={saveCurrentWeight} className="mt-4">
                <label
                  htmlFor="current-weight"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Update weight (kg)
                </label>
                <div className="flex gap-2">
                  <input
                    id="current-weight"
                    type="number"
                    min="20"
                    max="300"
                    step="0.1"
                    value={weightInput}
                    onChange={(event) => setWeightInput(event.target.value)}
                    required
                    className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2"
                  />
                  <button
                    type="submit"
                    disabled={savingWeight || loadingWeight}
                    className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingWeight ? "Saving..." : "Save"}
                  </button>
                </div>
                {weightMessage && (
                  <p role="status" className="mt-2 text-sm text-gray-700">
                    {weightMessage}
                  </p>
                )}
              </form>
            </div>
            {chartEntries.length > 1 ? (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-semibold text-gray-700">
                  Recent weight trend
                </h3>
                <svg
                  role="img"
                  aria-label="Chart of your recent weight entries"
                  viewBox="0 0 600 180"
                  className="h-40 w-full rounded-xl bg-white"
                >
                  <line
                    x1="24"
                    y1="158"
                    x2="576"
                    y2="158"
                    stroke="#cbd5e1"
                    strokeWidth="2"
                  />
                  <polyline
                    points={chartPoints}
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {chartEntries.map((entry, index) => {
                    const x =
                      chartEntries.length === 1
                        ? 300
                        : 24 + (index * 552) / (chartEntries.length - 1);
                    const y =
                      158 -
                      ((entry.weightKg - minChartWeight) / chartRange) * 112;
                    return (
                      <circle
                        key={`${entry.loggedAt}-${index}`}
                        cx={x}
                        cy={y}
                        r="5"
                        fill="#1d4ed8"
                      />
                    );
                  })}
                </svg>
                <div className="mt-2 space-y-1">
                  {chartEntries
                    .slice()
                    .reverse()
                    .slice(0, 5)
                    .map((entry, index) => (
                      <p
                        key={`${entry.loggedAt}-label-${index}`}
                        className="flex justify-between text-xs text-gray-600"
                      >
                        <span>
                          {new Date(entry.loggedAt).toLocaleDateString()}
                        </span>
                        <span>{entry.weightKg} kg</span>
                      </p>
                    ))}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-500">
                Save another measurement later to see your weight trend.
              </p>
            )}
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold text-gray-800 mb-3">
              Healthy Habits
            </h2>
            <p className="text-gray-600 mb-4">
              Pick one small change that feels realistic for you. Follow any
              personal guidance from your healthcare professional.
            </p>
            <ul className="list-disc list-inside text-gray-700 space-y-2">
              <li>Take a short walk or do another activity you enjoy</li>
              <li>Try to keep a regular sleep schedule</li>
              <li>Add a fruit or vegetable to a meal</li>
            </ul>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-lg border border-gray-200">
            <h2 className="text-2xl font-semibold text-gray-800 mb-3">
              Nutrition Guidance
            </h2>
            <p className="text-gray-600 mb-4">
              Your saved plans show meal suggestions and foods to prefer or
              avoid. Ask a nutritionist if you need personal advice.
            </p>
            <ul className="list-disc list-inside text-gray-700 space-y-2">
              <li>Open My Plans to review your saved plans</li>
              <li>Use the adherence buttons there to record your progress</li>
              <li>Contact a nutritionist for individual guidance</li>
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-lg p-8 border border-gray-200">
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            Start here
          </h2>
          <div className="space-y-4 text-gray-700">
            <p>
              1. If you do not have a diet plan yet, choose Generate Plan.
            </p>
            <p>
              2. To review a plan or record whether you followed it, choose My
              Plans.
            </p>
            <p>
              3. If you have health concerns or a plan shows a warning, contact
              a nutritionist.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <button
              onClick={() => navigate("/generate-plan")}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Generate Plan
            </button>
            <button
              onClick={() => navigate("/my-plans")}
              className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              View My Plans
            </button>
            <button
              onClick={() => navigate("/nutritionist-directory")}
              className="w-full sm:w-auto bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              Find a Nutritionist
            </button>
          </div>
          <div className="mt-8 border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900">
              Your data
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              Download a PDF copy of your profile, saved plans, tracking
              records, and messages. Passwords and login logs are not included.
            </p>
            <button
              type="button"
              onClick={downloadPersonalData}
              disabled={exportingData}
              className="mt-3 rounded-lg border border-gray-300 bg-white px-5 py-2 font-semibold text-gray-800 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {exportingData ? "Preparing PDF..." : "Download My Data PDF"}
            </button>
            {exportMessage && (
              <p role="status" className="mt-2 text-sm text-gray-700">
                {exportMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
